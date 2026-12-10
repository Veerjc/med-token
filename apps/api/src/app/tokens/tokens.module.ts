import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { QueueModule } from '../queue/queue.module';
import { TokensController } from './tokens.controller';
import { TokensService } from './tokens.service';
@Module({
  imports: [AuthModule, QueueModule],
  controllers: [TokensController],
  providers: [TokensService],
  exports: [TokensService],
})
export class TokensModule {}
