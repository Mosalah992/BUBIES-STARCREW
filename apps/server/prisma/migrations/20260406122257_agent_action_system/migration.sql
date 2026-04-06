-- AlterTable
ALTER TABLE "Task" ADD COLUMN "failureReason" TEXT;

-- CreateTable
CREATE TABLE "AgentActionHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "stationId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "roomId" TEXT,
    "actionKey" TEXT NOT NULL,
    "outcome" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "target" TEXT NOT NULL DEFAULT '',
    "payload" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AgentActionHistory_stationId_fkey" FOREIGN KEY ("stationId") REFERENCES "Station" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AgentActionHistory_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AgentActionHistory_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AgentActionHistory_stationId_createdAt_idx" ON "AgentActionHistory"("stationId", "createdAt");

-- CreateIndex
CREATE INDEX "AgentActionHistory_agentId_createdAt_idx" ON "AgentActionHistory"("agentId", "createdAt");

-- CreateIndex
CREATE INDEX "AgentActionHistory_roomId_idx" ON "AgentActionHistory"("roomId");
