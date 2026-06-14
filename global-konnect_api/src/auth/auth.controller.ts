import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Get()
  getHello(): string {
    return this.authService.getHello();
  }

  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth() {
    // passport redirects to Google automatically
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req: any, @Res() res: any) {
    const profile = req.user;
    const user = await this.usersService.findOrCreateOAuthUser(profile);
    const { access_token } = await this.authService.login({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return res.redirect(
      `http://localhost:5173/login/success?token=${access_token}`,
    );
  }
}
