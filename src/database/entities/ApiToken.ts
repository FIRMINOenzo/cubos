import {
  BaseEntity,
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('api_tokens')
export class ApiToken extends BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  provider!: string; // 'compliance', 'payment', 'notification', etc.

  @Column({ type: 'varchar', length: 100, nullable: false })
  tokenType!: string; // 'access_token', 'refresh_token', 'api_key', etc.

  @Column({ type: 'text', nullable: false })
  token!: string;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt!: Date | null; // null para tokens que não expiram

  @Column({ type: 'json', nullable: true })
  metadata!: Record<string, any> | null; // dados extras específicos do provider

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
