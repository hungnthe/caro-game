import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity()
export class CaroMatch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', nullable: true })
  roomId: string | null;

  // Lưu mảng nước đi dạng JSON
  @Column('simple-json')
  moves: { x: number; y: number; player: 'X' | 'O'; ts: number }[];

  // Chỉ định type = 'text' để tránh Object
  @Column({ type: 'text', nullable: true })
  winner: 'X' | 'O' | null;

  // SQLite nên dùng datetime
  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;

  @Column({ type: 'integer', default: 0 })
  durationMs: number;

  @Column({ type: 'text', nullable: true })
  pX: string | null;

  @Column({ type: 'text', nullable: true })
  pO: string | null;
}
