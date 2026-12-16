import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** Every tenant-owned table carries orgId; services always filter by it. */
@Entity('documents')
@Index(['orgId'])
export class Document {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() orgId: string;
  @Column() title: string;
  @Column('text') body: string;
  @Column({ default: 'General' }) category: string;
  @Column() authorId: string;
  @Column() authorName: string;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
