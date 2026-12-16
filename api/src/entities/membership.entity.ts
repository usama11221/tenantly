import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from '../common/roles';
import { Organization } from './organization.entity';
import { User } from './user.entity';

@Entity('memberships')
@Index(['userId', 'orgId'], { unique: true })
export class Membership {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() userId: string;
  @Column() orgId: string;
  @Column({ type: 'varchar' }) role: Role;
  @ManyToOne(() => User, { onDelete: 'CASCADE', eager: true }) user: User;
  @ManyToOne(() => Organization, { onDelete: 'CASCADE', eager: true }) org: Organization;
  @CreateDateColumn() createdAt: Date;
}
