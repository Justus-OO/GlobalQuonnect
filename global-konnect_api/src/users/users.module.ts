import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service.js';
import { User } from './user.entity.js';

@Module({
  // This line tells TypeORM to create the repository for this entity
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UsersService],
  exports: [UsersService, TypeOrmModule], // Exporting TypeOrmModule so the repository remains available
})
export class UsersModule {}
