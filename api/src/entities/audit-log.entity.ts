import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('audit_logs')
@Index(['orgId', 'createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() orgId: string;
  @Column() actorId: string;
  @Column() actorName: string;
  @Column() action: string;
  @Column({ default: '' }) target: string;
  @CreateDateColumn() createdAt: Date;
}
