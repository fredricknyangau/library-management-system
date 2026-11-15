import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

const BCRYPT_ROUNDS = 12; // ~250ms/hash on a modern CPU
// Valid bcrypt hash of a random string: compared against when the email is unknown,
// so response time doesn't reveal which emails exist.
const DUMMY_HASH = '$2b$12$BdVkgSi0IhODvKljPdVp2.huB8sU/bvIq4u9Rh2r2R0ujAgRu86Xu';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    const password = await hash(dto.password, BCRYPT_ROUNDS);
    try {
      // role is never taken from input: self-registration is always PATRON
      const user = await this.prisma.user.create({
        data: { email, name: dto.name, password },
        select: { id: true, email: true, name: true, role: true },
      });
      return { user, accessToken: await this.sign(user.id, user.role) };
    } catch (e) {
      if ((e as { code?: string })?.code === 'P2002') throw new ConflictException('Email already registered');
      throw e;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    const ok = await compare(dto.password, user?.password || DUMMY_HASH);
    if (!user || !ok) throw new UnauthorizedException('Invalid credentials');
    return {
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      accessToken: await this.sign(user.id, user.role),
    };
  }

  private sign(sub: number, role: string) {
    return this.jwt.signAsync({ sub, role });
  }
}
