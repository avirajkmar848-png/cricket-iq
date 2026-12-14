/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `players` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name]` on the table `venues` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "Phase" AS ENUM ('POWERPLAY', 'MIDDLE', 'DEATH', 'SUPEROVER');

-- CreateEnum
CREATE TYPE "BowlingType" AS ENUM ('PACE', 'SPIN', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "BattingHand" AS ENUM ('RIGHT', 'LEFT', 'UNKNOWN');

-- DropIndex
DROP INDEX "players_name_idx";

-- DropIndex
DROP INDEX "venues_name_city_key";

-- AlterTable
ALTER TABLE "players" ADD COLUMN     "battingHand" "BattingHand" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "bowlingType" "BowlingType" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "isWicketkeeper" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "matches" (
    "id" SERIAL NOT NULL,
    "cricsheetId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "season" INTEGER NOT NULL,
    "venueId" INTEGER NOT NULL,
    "team1Id" INTEGER NOT NULL,
    "team2Id" INTEGER NOT NULL,
    "winnerId" INTEGER,
    "tossWinnerId" INTEGER,
    "tossDecision" TEXT,
    "resultType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deliveries" (
    "id" SERIAL NOT NULL,
    "matchId" INTEGER NOT NULL,
    "season" INTEGER NOT NULL,
    "venueId" INTEGER NOT NULL,
    "battingTeamId" INTEGER NOT NULL,
    "bowlingTeamId" INTEGER NOT NULL,
    "inning" INTEGER NOT NULL,
    "isSuperOver" BOOLEAN NOT NULL DEFAULT false,
    "over" INTEGER NOT NULL,
    "ballInOver" INTEGER NOT NULL,
    "batterId" INTEGER NOT NULL,
    "bowlerId" INTEGER NOT NULL,
    "batRuns" INTEGER NOT NULL DEFAULT 0,
    "extras" INTEGER NOT NULL DEFAULT 0,
    "totalRuns" INTEGER NOT NULL DEFAULT 0,
    "isLegal" BOOLEAN NOT NULL,
    "isWide" BOOLEAN NOT NULL DEFAULT false,
    "isNoBall" BOOLEAN NOT NULL DEFAULT false,
    "isWicket" BOOLEAN NOT NULL DEFAULT false,
    "wicketKind" TEXT,
    "isBatterOut" BOOLEAN NOT NULL DEFAULT false,
    "cumRuns" INTEGER NOT NULL,
    "cumWickets" INTEGER NOT NULL,
    "ballsLeft" INTEGER NOT NULL,
    "target" INTEGER,
    "phase" "Phase" NOT NULL,

    CONSTRAINT "deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "matches_cricsheetId_key" ON "matches"("cricsheetId");

-- CreateIndex
CREATE INDEX "matches_season_idx" ON "matches"("season");

-- CreateIndex
CREATE INDEX "matches_venueId_idx" ON "matches"("venueId");

-- CreateIndex
CREATE INDEX "matches_team1Id_idx" ON "matches"("team1Id");

-- CreateIndex
CREATE INDEX "matches_team2Id_idx" ON "matches"("team2Id");

-- CreateIndex
CREATE INDEX "deliveries_matchId_idx" ON "deliveries"("matchId");

-- CreateIndex
CREATE INDEX "deliveries_season_idx" ON "deliveries"("season");

-- CreateIndex
CREATE INDEX "deliveries_phase_idx" ON "deliveries"("phase");

-- CreateIndex
CREATE INDEX "deliveries_venueId_idx" ON "deliveries"("venueId");

-- CreateIndex
CREATE INDEX "deliveries_battingTeamId_idx" ON "deliveries"("battingTeamId");

-- CreateIndex
CREATE INDEX "deliveries_bowlingTeamId_idx" ON "deliveries"("bowlingTeamId");

-- CreateIndex
CREATE INDEX "deliveries_batterId_idx" ON "deliveries"("batterId");

-- CreateIndex
CREATE INDEX "deliveries_bowlerId_idx" ON "deliveries"("bowlerId");

-- CreateIndex
CREATE INDEX "deliveries_batterId_bowlerId_idx" ON "deliveries"("batterId", "bowlerId");

-- CreateIndex
CREATE INDEX "deliveries_batterId_bowlingTeamId_idx" ON "deliveries"("batterId", "bowlingTeamId");

-- CreateIndex
CREATE UNIQUE INDEX "players_name_key" ON "players"("name");

-- CreateIndex
CREATE UNIQUE INDEX "venues_name_key" ON "venues"("name");

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "venues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_team1Id_fkey" FOREIGN KEY ("team1Id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_team2Id_fkey" FOREIGN KEY ("team2Id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_tossWinnerId_fkey" FOREIGN KEY ("tossWinnerId") REFERENCES "teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "venues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_battingTeamId_fkey" FOREIGN KEY ("battingTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_bowlingTeamId_fkey" FOREIGN KEY ("bowlingTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_batterId_fkey" FOREIGN KEY ("batterId") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_bowlerId_fkey" FOREIGN KEY ("bowlerId") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
