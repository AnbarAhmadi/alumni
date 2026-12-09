-- Alumni directory (Week 11, ddd.md Alumni directory): sort names with Turkish rules
-- (C, Ç, D ... S, Ş, T), not by bytes (the Alpine image's default collation puts Ç and Ş
-- after Z). Prisma's schema can't express a collation, so it is set here; the data is unchanged.
ALTER TABLE "users" ALTER COLUMN "fullName" TYPE TEXT COLLATE "tr-x-icu";
