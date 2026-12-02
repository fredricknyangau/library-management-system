import 'dotenv/config';
import { hash } from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Role } from '../src/generated/prisma/client.js';
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL as string }),
});

const genres = ['African Literature', 'Science Fiction', 'Computer Science', 'Biography & Memoir'];

type SeedBook = { title: string; author: string; publishedYear: number; genre: string };

const books: SeedBook[] = [
  { title: 'Things Fall Apart', author: 'Chinua Achebe', publishedYear: 1958, genre: 'African Literature' },
  { title: 'Weep Not, Child', author: "Ngũgĩ wa Thiong'o", publishedYear: 1964, genre: 'African Literature' },
  { title: 'The River Between', author: "Ngũgĩ wa Thiong'o", publishedYear: 1965, genre: 'African Literature' },
  { title: 'A Grain of Wheat', author: "Ngũgĩ wa Thiong'o", publishedYear: 1967, genre: 'African Literature' },
  { title: 'Half of a Yellow Sun', author: 'Chimamanda Ngozi Adichie', publishedYear: 2006, genre: 'African Literature' },
  { title: 'Foundation', author: 'Isaac Asimov', publishedYear: 1951, genre: 'Science Fiction' },
  { title: 'Dune', author: 'Frank Herbert', publishedYear: 1965, genre: 'Science Fiction' },
  { title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', publishedYear: 1969, genre: 'Science Fiction' },
  { title: 'Binti', author: 'Nnedi Okorafor', publishedYear: 2015, genre: 'Science Fiction' },
  { title: 'The Pragmatic Programmer', author: 'Andrew Hunt & David Thomas', publishedYear: 1999, genre: 'Computer Science' },
  { title: 'Clean Code', author: 'Robert C. Martin', publishedYear: 2008, genre: 'Computer Science' },
  { title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', publishedYear: 2017, genre: 'Computer Science' },
  { title: 'Introduction to Algorithms', author: 'Cormen, Leiserson, Rivest, Stein', publishedYear: 1990, genre: 'Computer Science' },
  { title: 'Long Walk to Freedom', author: 'Nelson Mandela', publishedYear: 1994, genre: 'Biography & Memoir' },
  { title: 'Unbowed', author: 'Wangari Maathai', publishedYear: 2006, genre: 'Biography & Memoir' },
  { title: 'Born a Crime', author: 'Trevor Noah', publishedYear: 2016, genre: 'Biography & Memoir' },
];

async function main(): Promise<void> {
  for (const name of genres) {
    await prisma.genre.upsert({ where: { name }, update: {}, create: { name } });
  }

  for (const [i, b] of books.entries()) {
    const isbn = `SEED-${String(i + 1).padStart(4, '0')}`;
    const genre = { connect: { name: b.genre } };   // FK resolved via the unique genre name
    await prisma.book.upsert({
      where: { title_author: { title: b.title, author: b.author } }, // from @@unique([title, author])
      update: { publishedYear: b.publishedYear, genre },
      create: { title: b.title, author: b.author, isbn, publishedYear: b.publishedYear, genre },
    });
  }

  const password = await hash(process.env.SEED_LIBRARIAN_PASSWORD ?? 'ChangeMe123!', 12);
  await prisma.user.upsert({
    where: { email: 'librarian@library.test' },
    update: { password },
    create: { email: 'librarian@library.test', name: 'Head Librarian', password, role: Role.LIBRARIAN },
  });

  const spaces = [
    { name: 'Quiet Study Room A', capacity: 4, location: '1st Floor, East Wing' },
    { name: 'Group Collaboration Room B', capacity: 8, location: '2nd Floor, North Wing' },
    { name: 'Media & Audio Lab C', capacity: 2, location: '2nd Floor, Media Center' },
    { name: 'Reading Pod D', capacity: 1, location: '1st Floor, Quiet Zone' },
    { name: 'Conference Room E', capacity: 12, location: '3rd Floor, West Wing' },
  ];

  for (const s of spaces) {
    await prisma.space.upsert({
      where: { name: s.name },
      update: { capacity: s.capacity, location: s.location },
      create: s,
    });
  }

  const [g, bk, sp] = await Promise.all([prisma.genre.count(), prisma.book.count(), prisma.space.count()]);
  console.log(`Seeded ${g} genres, ${bk} books, ${sp} spaces`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());