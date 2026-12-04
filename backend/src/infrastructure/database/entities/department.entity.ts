import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('departments')
export class DepartmentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255, unique: true })
  name: string;

  @Column({ name: 'faculty_name', length: 255 })
  facultyName: string;

  @Column({ name: 'head_full_name', type: 'varchar', length: 150, nullable: true })
  headFullName: string | null;

  @Column({ name: 'head_title', type: 'varchar', length: 100, nullable: true })
  headTitle: string | null;

  @Column({ name: 'min_internship_days', type: 'int', default: 20 })
  minInternshipDays: number;

  @Column({ name: 'max_internship_days', type: 'int', default: 60 })
  maxInternshipDays: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

