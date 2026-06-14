import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

// Defining auth providers for the platform
export enum AuthProvider {
  LOCAL = 'local',
  GOOGLE = 'google',
}

// Defining roles for the platform
export enum UserRole {
  APPLICANT = 'applicant',
  EMPLOYER = 'employer',
  ADMIN = 'admin',
}

@Entity('users') // explicitly names the table 'users' in PostgreSQL
export class User {
  @PrimaryGeneratedColumn('uuid') // Uses secure UUIDs instead of 1, 2, 3...
  id!: string;

  @Column({ unique: true })
  email!: string;

  // Security detail: 'select: false' ensures we never accidentall
  // return the password hash to the frontend when fetching users.
  @Column({ select: false, nullable: true })
  passwordHash?: string;

  @Column({
    type: 'enum',
    enum: AuthProvider,
    default: AuthProvider.LOCAL,
  })
  provider: AuthProvider = AuthProvider.LOCAL;

  @Column({ nullable: true })
  providerId?: string;

  @Column({ nullable: true })
  firstName?: string;

  @Column({ nullable: true })
  lastName?: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.APPLICANT,
  })
  role: UserRole = UserRole.APPLICANT;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
