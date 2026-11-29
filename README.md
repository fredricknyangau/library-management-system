# Library Management System

This is the backend for a library management system I'm building as part of the Power Learn Project full-stack engineering track. This first part is the **data layer**: the database schema for the book catalog, the migrations, a seed script, and a NestJS service that connects the API to the database.

I come from writing raw SQL and explicit migrations, so this was my first time using Prisma. I treated it as a typed layer that writes the DDL for me, and I read every generated `migration.sql` to make sure it was doing what I expected.

## Tech stack

| Layer | Tool |
|---|---|
| API framework | NestJS 12 (TypeScript, ESM) |
| ORM / migrations | Prisma 7 with the `@prisma/adapter-pg` driver adapter |
| Database | PostgreSQL (hosted) |
| Seed runner | tsx |

## Project structure

```
library-management-system/
├── README.md
├── api/
│   ├── prisma/
│   │   ├── schema.prisma        # data model: Role, User, Genre, Book, Review
│   │   ├── seed.ts              # inserts 4 genres, 16 books, 1 librarian
│   │   └── migrations/          # generated SQL migrations (committed)
│   ├── prisma7.config.ts        # Prisma config: schema path, migrations, seed, DATABASE_URL
│   ├── src/
│   │   ├── prisma/
│   │   │   ├── prisma.service.ts   # extends PrismaClient, connects on module init
│   │   │   └── prisma.module.ts    # global module so any feature can inject PrismaService
│   │   ├── generated/prisma/       # generated Prisma client (gitignored)
│   │   └── app.module.ts
│   └── .env.example
└── client/
    ├── src/
    │   ├── components/          # catalog cards, search, genre filter, and grid
    │   └── pages/               # catalog and book-detail routes
    └── .env.example
```

## Frontend

The React/Vite catalog reads books and genres from the API. Copy the client env template, set `VITE_API_URL` to the API origin (default: `http://localhost:3000`), then start the client:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Start the API separately as described below. Search is debounced, and the catalog supports genre filtering, pagination, and individual book detail pages.

## Getting started

### 1. Install dependencies

```bash
cd api
npm install
```

### 2. Configure the database

Copy the example env file, then replace the placeholder with your hosted PostgreSQL connection string. Use the **direct** (non-pooled) URL, because migrations need a direct connection.

```bash
cp .env.example .env
```

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require"
JWT_SECRET="replace-with-a-random-secret-at-least-32-characters-long"
```

Generate a unique JWT secret for your environment (for example, with `openssl rand -hex 32`) and replace the placeholder. `.env` is gitignored, so real credentials are never committed.

### 3. Run migrations and generate the client

```bash
npx prisma migrate dev
npx prisma generate
```

In Prisma 7, `migrate dev` no longer generates the client automatically, so `generate` is a separate step.

### 4. Seed the database

```bash
npx prisma db seed
```

Expected output:

```
Seeded 4 genres, 16 books
```

The seed uses upserts, so I can run it as many times as I want without creating duplicates.

### 5. Start the API

```bash
npm run start:dev
```

The app should log `Nest application successfully started`. `PrismaService` connects to the database when the module starts, so if `DATABASE_URL` is wrong the app fails immediately instead of failing on the first request.

## Data model

```
User (id, email UNIQUE, name, role: Role)
  │ 1
  │ *
Review (id, rating 1-5, comment, bookId FK, userId FK)
  │ *
  │ 1
Book (id, title, author, publishedYear, copies, genreId FK)   UNIQUE(title, author)
  │ *
  │ 1
Genre (id, name UNIQUE)
```

- **Role** is an enum with two values: `PATRON` and `LIBRARIAN`. New users default to `PATRON`.
- **Genre** has a unique name.
- **Book** belongs to exactly one Genre through the `genreId` foreign key.
- **Review** (stretch task) links one User to one Book, with a rating and an optional comment.

## Schema Decisions

### Why Book references Genre instead of embedding it

I made Genre its own table and gave Book a `genreId` foreign key, instead of storing the genre name as text inside every book row. My reasons:

1. **One source of truth.** Each genre name exists in exactly one row. If I rename "Sci-Fi" to "Science Fiction", that is one `UPDATE` on the Genre table. If the name were embedded, I would have to update every book in that genre and hope I didn't miss any, or end up with "Sci-Fi", "sci fi" and "Science Fiction" all meaning the same thing.

2. **The database enforces the rules.** The foreign key means a book cannot point to a genre that doesn't exist. I set `onDelete: Restrict`, so the database also refuses to delete a genre that still has books. I tested this: deleting "Science Fiction" fails with a foreign key error. The rule doesn't depend on the application code remembering to check.

3. **Fast lookups by genre.** "Show me all books in this genre" is the main query a catalog runs. I added `@@index([genreId])` because PostgreSQL does not create indexes on foreign key columns automatically.

4. **Room to grow.** If genres later need more fields (a description, a parent genre, a display order), I can add columns to the Genre table without touching every book.

**The tradeoff:** reading a book together with its genre needs a join. In Prisma that is `include: { genre: true }`. For a library catalog this cost is tiny compared to the integrity I get.

### Other decisions

- **`@@unique([title, author])` on Book.** This gives each book a natural key. The seed uses it in its upserts, which is what makes the seed safe to re-run.
- **`Role` as an enum, not a string.** The database rejects any value other than `PATRON` or `LIBRARIAN`, so a typo like `"libarian"` can never be saved.
- **`@@unique([bookId, userId])` on Review.** Each user can review a book only once.
- **Rating limited to 1-5 with a CHECK constraint.** Prisma's schema language can't express CHECK constraints, so I created the migration with `--create-only` and added this line to the generated SQL by hand:

  ```sql
  ALTER TABLE "Review" ADD CONSTRAINT "review_rating_range" CHECK ("rating" BETWEEN 1 AND 5);
  ```

  I tested it: a rating of 5 is accepted and a rating of 6 is rejected by the database.

- **Cascade on Review, Restrict on Book → Genre.** A review has no meaning without its book or user, so deleting either one removes its reviews. A book without a genre would be broken data, so genres with books can't be deleted.

## Prisma vs a document database

What felt most different was that **Prisma makes me declare every relationship on both sides**.

In a document database like MongoDB, I would probably embed the genre inside each book document, something like `{ title: "Dune", genre: { name: "Science Fiction" } }`. There is no foreign key and no join; the data just sits inside the document.

In Prisma, `Book` has `genreId` (a real column) **and** `genre` (a relation field), and `Genre` has `books Book[]`. Neither `genre` nor `books` is a column in the database. They exist only so the generated client knows how to follow the relationship. Only `genreId` is stored.

At first this looked like extra typing. It made sense once I saw that it pushed me to think about the relationship up front: which side holds the foreign key, what happens on delete, and which queries need an index. In a document database I could have skipped those decisions, and the problems would have shown up later as inconsistent data.

## Verifying the data

To check the seeded data directly in PostgreSQL:

```sql
SELECT g.name, COUNT(b.id) AS books
FROM "Genre" g
LEFT JOIN "Book" b ON b."genreId" = g.id
GROUP BY g.name
ORDER BY g.name;
```

| name | books |
|---|---|
| African Literature | 5 |
| Biography & Memoir | 3 |
| Computer Science | 4 |
| Science Fiction | 4 |

The table names are in double quotes because Prisma creates PascalCase table names, and PostgreSQL folds unquoted identifiers to lowercase.

## Author

Fredrick Nyang'au · [GitHub](https://github.com/fredricknyangau) · [LinkedIn](https://linkedin.com/in/fredricknyangau)