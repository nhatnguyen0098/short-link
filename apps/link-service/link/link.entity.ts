import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('links')
@Index('idx_links_short_code', ['shortCode'], { unique: true })
@Index('idx_links_original_url', ['originalUrl'])
export class Link {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  shortCode!: string | null;

  @Column({ type: 'text' })
  originalUrl!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
