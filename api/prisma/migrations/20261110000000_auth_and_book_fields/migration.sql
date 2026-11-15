-- User.password: existing rows get '' (never matches a bcrypt hash => locked until reseeded/reset)
ALTER TABLE "User" ADD COLUMN "password" TEXT NOT NULL DEFAULT '';
ALTER TABLE "User" ALTER COLUMN "password" DROP DEFAULT;

-- Book.isbn: backfill legacy rows with a unique placeholder, then enforce NOT NULL + UNIQUE
ALTER TABLE "Book" ADD COLUMN "isbn" TEXT;
UPDATE "Book" SET "isbn" = 'LEGACY-' || "id" WHERE "isbn" IS NULL;
ALTER TABLE "Book" ALTER COLUMN "isbn" SET NOT NULL;
CREATE UNIQUE INDEX "Book_isbn_key" ON "Book"("isbn");

-- copies -> totalCopies (rename preserves data)
ALTER TABLE "Book" RENAME COLUMN "copies" TO "totalCopies";
ALTER TABLE "Book" ADD CONSTRAINT "book_total_copies_nonneg" CHECK ("totalCopies" >= 0);
