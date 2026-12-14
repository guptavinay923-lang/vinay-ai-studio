
const {
  assertExternalUsageAllowed
} = require("../services/costPermission");

const {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand
} = require("@aws-sdk/client-s3");

const requiredSettings = [
  "STORAGE_ENDPOINT",
  "STORAGE_BUCKET",
  "STORAGE_ACCESS_KEY",
  "STORAGE_SECRET_KEY"
];

function createStorageClient() {
  const missing = requiredSettings.filter(
    key => !process.env[key]
  );

  if (missing.length) {
    throw new Error(
      `Missing cloud storage settings: ${missing.join(", ")}`
    );
  }

  return new S3Client({
    region: process.env.STORAGE_REGION || "auto",
    endpoint: process.env.STORAGE_ENDPOINT,
    credentials: {
      accessKeyId: process.env.STORAGE_ACCESS_KEY,
      secretAccessKey: process.env.STORAGE_SECRET_KEY
    }
  });
}

async function uploadFile(file, key) {
  assertExternalUsageAllowed({
    service: "Cloud Storage Upload",
    costType: "paid"
  });

  const client = createStorageClient();

  await client.send(
    new PutObjectCommand({
      Bucket: process.env.STORAGE_BUCKET,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype
    })
  );

  return {
    key,
    url: `${process.env.STORAGE_PUBLIC_URL}/${key}`
  };
}

async function deleteFile(key) {
  assertExternalUsageAllowed({
    service: "Cloud Storage Delete",
    costType: "paid"
  });

  const client = createStorageClient();

  await client.send(
    new DeleteObjectCommand({
      Bucket: process.env.STORAGE_BUCKET,
      Key: key
    })
  );
}

module.exports = {
  uploadFile,
  deleteFile
};
