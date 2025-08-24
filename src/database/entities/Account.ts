import {
  BaseEntity,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Person } from './Person';

@Entity('accounts')
@Index('IDX_account_person_deleted', ['personId', 'isDeleted'])
export class Account extends BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', nullable: false })
  branch: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', nullable: false })
  account: string;

  @Column({ type: 'uuid', nullable: false })
  personId: string;

  @ManyToOne(() => Person, { nullable: false })
  @JoinColumn({ name: 'personId' })
  person: Person;

  @CreateDateColumn({ type: 'timestamp', nullable: false })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp', nullable: false })
  updatedAt: Date;

  @Column({ type: 'integer', default: 0 })
  balance: number;

  @Column({ type: 'boolean', default: false })
  isDeleted: boolean;
}
