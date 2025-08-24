import {
  BaseEntity,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Account } from './Account';

export enum TransactionType {
  CREDIT = 'credit',
  DEBIT = 'debit',
}

@Entity('transactions')
export class Transaction extends BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'integer', nullable: false })
  value: number;

  @Column({ type: 'varchar', nullable: false })
  description: string;

  @Column({ type: 'varchar', nullable: false })
  type: TransactionType;

  @Index()
  @Column({ type: 'uuid', nullable: false })
  accountId: string;

  @ManyToOne(() => Account, { nullable: false })
  @JoinColumn({ name: 'accountId' })
  account: Account;

  @Column({ type: 'uuid', nullable: true })
  revertedTransactionId?: string;

  @OneToOne(() => Transaction, { nullable: true })
  @JoinColumn({ name: 'revertedTransactionId' })
  revertedTransaction?: Transaction;

  @Column({ type: 'uuid', nullable: true })
  linkedTransactionId?: string;

  @OneToOne(() => Transaction, { nullable: true })
  @JoinColumn({ name: 'linkedTransactionId' })
  linkedTransaction?: Transaction;

  @CreateDateColumn({ type: 'timestamp', nullable: false })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp', nullable: false })
  updatedAt: Date;
}
