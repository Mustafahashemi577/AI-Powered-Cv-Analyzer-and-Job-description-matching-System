/*
  Warnings:

  - You are about to drop the column `image_url` on the `users` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[profile_picture_id]` on the table `users` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "AttachmentType" AS ENUM ('PROFILE_PICTURE', 'CV');

-- AlterTable
ALTER TABLE "users" DROP COLUMN "image_url",
ADD COLUMN     "profile_picture_id" UUID;

-- CreateTable
CREATE TABLE "attachments" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "attachment_type" "AttachmentType" NOT NULL,
    "bucket_name" TEXT NOT NULL,
    "object_key" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "attachments_user_id_attachment_type_idx" ON "attachments"("user_id", "attachment_type");

-- CreateIndex
CREATE UNIQUE INDEX "attachments_bucket_name_object_key_key" ON "attachments"("bucket_name", "object_key");

-- CreateIndex
CREATE UNIQUE INDEX "users_profile_picture_id_key" ON "users"("profile_picture_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_profile_picture_id_fkey" FOREIGN KEY ("profile_picture_id") REFERENCES "attachments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
