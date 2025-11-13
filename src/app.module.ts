import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CaroModule } from './caro/controller/caro.module';
import { CaroMatch } from './caro/entities/caro-match.entity';


@Module({
  imports: [
     TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'caro.db',
      entities: [CaroMatch],
      synchronize: true, // dùng cho bài test/local
    }),
    CaroModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
