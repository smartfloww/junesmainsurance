import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(scriptDirectory, "..");
const mediaDirectory = path.join(projectDirectory, "dummy-media");
const bucketName = "website-media";

const contentTypes = new Map([
  [".avif", "image/avif"],
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"],
  [".mp4", "video/mp4"],
  [".webm", "video/webm"],
]);

async function getFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await getFiles(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
}

function fail(message) {
  console.error(`Media upload stopped: ${message}`);
  process.exit(1);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  fail(
    "set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.",
  );
}

let files;
try {
  files = await getFiles(mediaDirectory);
} catch (error) {
  if (error?.code === "ENOENT") {
    fail("the dummy-media folder was not found in the project.");
  }
  throw error;
}

if (files.length === 0) {
  fail("there are no files inside dummy-media to upload.");
}

const unsupportedFiles = files.filter(
  (filePath) => !contentTypes.has(path.extname(filePath).toLowerCase()),
);
if (unsupportedFiles.length > 0) {
  fail(
    `unsupported file type(s): ${unsupportedFiles
      .map((filePath) => path.relative(mediaDirectory, filePath))
      .join(", ")}. Supported types: WebP, AVIF, JPEG, PNG, MP4 and WebM.`,
  );
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: bucket, error: bucketError } = await supabase.storage.getBucket(
  bucketName,
);
if (bucketError || !bucket) {
  fail(
    `could not find the "${bucketName}" bucket. Create it in Supabase Storage first and make it public. ${bucketError?.message ?? ""}`.trim(),
  );
}

let failedUploads = 0;
for (const filePath of files) {
  const bucketPath = path
    .relative(mediaDirectory, filePath)
    .split(path.sep)
    .join("/");
  const fileBuffer = await readFile(filePath);
  const { error } = await supabase.storage
    .from(bucketName)
    .upload(bucketPath, fileBuffer, {
      contentType: contentTypes.get(path.extname(filePath).toLowerCase()),
      upsert: true,
    });

  if (error) {
    failedUploads += 1;
    console.error(`FAILED ${bucketPath}: ${error.message}`);
  } else {
    console.log(`Uploaded ${bucketPath}`);
  }
}

if (failedUploads > 0) {
  fail(`${failedUploads} file(s) could not be uploaded. See the errors above.`);
}

console.log(`Done. Uploaded ${files.length} file(s) to "${bucketName}".`);
