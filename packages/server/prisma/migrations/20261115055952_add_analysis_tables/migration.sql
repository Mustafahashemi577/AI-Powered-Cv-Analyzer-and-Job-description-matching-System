-- CreateEnum
CREATE TYPE "AnalysisStage" AS ENUM ('EXTRACTING', 'SKILLS', 'COMPARING', 'RECOMMENDATIONS');

-- CreateEnum
CREATE TYPE "SkillImportance" AS ENUM ('MUST_HAVE', 'NICE_TO_HAVE');

-- CreateEnum
CREATE TYPE "SkillResult" AS ENUM ('EXACT', 'RELATED', 'MISSING');

-- CreateEnum
CREATE TYPE "Severity" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- AlterTable
ALTER TABLE "cvs" ADD COLUMN     "parsed_data" JSONB;

-- AlterTable
ALTER TABLE "job_descriptions" ADD COLUMN     "parsed_data" JSONB;

-- CreateTable
CREATE TABLE "analyses" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "cv_id" UUID NOT NULL,
    "job_description_id" UUID NOT NULL,
    "status" "ProcessingStatus" NOT NULL DEFAULT 'PROCESSING',
    "stage" "AnalysisStage",
    "total_score" SMALLINT,
    "warning" TEXT,
    "summary" TEXT,
    "strengths" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "improvements" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "error_message" TEXT,
    "llm_model" TEXT,
    "duration_ms" INTEGER,
    "tokens_used" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "analyses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analysis_scores" (
    "id" UUID NOT NULL,
    "analysis_id" UUID NOT NULL,
    "category" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL,
    "points" DOUBLE PRECISION NOT NULL,
    "level" SMALLINT,
    "reason" TEXT,
    "evidence" TEXT,

    CONSTRAINT "analysis_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analysis_skills" (
    "id" UUID NOT NULL,
    "analysis_id" UUID NOT NULL,
    "skill" TEXT NOT NULL,
    "importance" "SkillImportance" NOT NULL,
    "result" "SkillResult" NOT NULL,
    "note" TEXT,

    CONSTRAINT "analysis_skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recommendations" (
    "id" UUID NOT NULL,
    "analysis_id" UUID NOT NULL,
    "severity" "Severity" NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "problem" TEXT,
    "suggestion" TEXT,

    CONSTRAINT "recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "analyses_user_id_created_at_idx" ON "analyses"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "analyses_cv_id_idx" ON "analyses"("cv_id");

-- CreateIndex
CREATE INDEX "analyses_job_description_id_idx" ON "analyses"("job_description_id");

-- CreateIndex
CREATE UNIQUE INDEX "analysis_scores_analysis_id_category_key" ON "analysis_scores"("analysis_id", "category");

-- CreateIndex
CREATE INDEX "analysis_skills_analysis_id_idx" ON "analysis_skills"("analysis_id");

-- CreateIndex
CREATE INDEX "recommendations_analysis_id_idx" ON "recommendations"("analysis_id");

-- AddForeignKey
ALTER TABLE "analyses" ADD CONSTRAINT "analyses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analyses" ADD CONSTRAINT "analyses_cv_id_fkey" FOREIGN KEY ("cv_id") REFERENCES "cvs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analyses" ADD CONSTRAINT "analyses_job_description_id_fkey" FOREIGN KEY ("job_description_id") REFERENCES "job_descriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_scores" ADD CONSTRAINT "analysis_scores_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analyses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_skills" ADD CONSTRAINT "analysis_skills_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analyses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analyses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
