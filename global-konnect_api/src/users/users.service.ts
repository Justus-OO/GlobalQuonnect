import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hash } from 'bcrypt';
import { User, UserRole, AuthProvider } from './user.entity.js';

interface OAuthUserProfile {
  email: string;
  firstName?: string;
  lastName?: string;
  providerId: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  // Used during login to verify credentials
  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email },
      // We explicitly select the passwordHash here because we hid it in the entity by default
      select: {
        id: true,
        email: true,
        passwordHash: true,
        role: true,
        firstName: true,
        lastName: true,
      },
    });
  }

  async findOrCreateOAuthUser(
    profile: OAuthUserProfile,
  ): Promise<Omit<User, 'passwordHash'>> {
    const normalizedEmail = profile.email.toLowerCase().trim();

    let user = await this.usersRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (!user) {
      const newUser = this.usersRepository.create({
        email: normalizedEmail,
        firstName: profile.firstName,
        lastName: profile.lastName,
        provider: AuthProvider.GOOGLE,
        providerId: profile.providerId,
      });
      user = await this.usersRepository.save(newUser);
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  // Used during registration
  async create(
    userData: Partial<User> & { email: string },
    plainTextPassword: string,
  ): Promise<Omit<User, 'passwordHash'>> {
    // 1. Check if user already exists
    const existingUser = await this.usersRepository.findOne({
      where: { email: userData.email },
    });

    if (existingUser) {
      throw new ConflictException('A user with this email already exists');
    }

    // 2. Hash the password (10 salt rounds is the industry standard balance of speed/security)
    const saltRounds = 10;
    const hashedPassword = await hash(plainTextPassword, saltRounds);

    // 3. Create and save the new user
    const newUser = this.usersRepository.create({
      ...userData,
      passwordHash: hashedPassword,
      role: userData.role ?? UserRole.APPLICANT,
    });

    const savedUser = await this.usersRepository.save(newUser);

    // 4. Strip the password hash from the returned object before sending it to the controller
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, ...result } = savedUser;
    return result;
  }
}
