-- AddForeignKey
ALTER TABLE "daily_settlements" ADD CONSTRAINT "daily_settlements_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
