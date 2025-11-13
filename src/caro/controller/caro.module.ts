import { Module } from '@nestjs/common';
import { CaroGateway } from '../gateway/caro.gateway';
import { CaroService } from '../service/caro.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CaroMatch } from '../entities/caro-match.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CaroMatch])],
  providers: [CaroGateway, CaroService],
})
export class CaroModule {}
  