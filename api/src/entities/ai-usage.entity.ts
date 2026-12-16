import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('ai_usage')
@Index(['orgId', 'period'])
export class AiUsage {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() orgId: string;
  @Column() userId: string;
  /** YYYY-MM, used for monthly quotas per tenant */
  @Column() period: string;
  @Column() provider: string;
  @Column({ default: 0 }) promptChars: number;
  @CreateDateColumn() createdAt: Date;
}
