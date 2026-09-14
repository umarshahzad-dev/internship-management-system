import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AcademicPortalExtensions1760000000001 implements MigrationInterface {
  name = 'AcademicPortalExtensions1760000000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Extend departments
    const departmentsTable = await queryRunner.getTable('departments');
    if (departmentsTable) {
      if (!departmentsTable.findColumnByName('head_full_name')) {
        await queryRunner.addColumn(
          'departments',
          new TableColumn({
            name: 'head_full_name',
            type: 'varchar',
            length: '150',
            isNullable: true,
          }),
        );
      }
      if (!departmentsTable.findColumnByName('head_title')) {
        await queryRunner.addColumn(
          'departments',
          new TableColumn({
            name: 'head_title',
            type: 'varchar',
            length: '100',
            isNullable: true,
          }),
        );
      }
    }

    // 2. Extend daily_logs
    const dailyLogsTable = await queryRunner.getTable('daily_logs');
    if (dailyLogsTable && !dailyLogsTable.findColumnByName('revision_requested')) {
      await queryRunner.addColumn(
        'daily_logs',
        new TableColumn({
          name: 'revision_requested',
          type: 'boolean',
          default: false,
        }),
      );
    }

    // 3. Extend internships
    const internshipsTable = await queryRunner.getTable('internships');
    if (internshipsTable) {
      if (!internshipsTable.findColumnByName('academic_finalized_at')) {
        await queryRunner.addColumn(
          'internships',
          new TableColumn({
            name: 'academic_finalized_at',
            type: 'timestamptz',
            isNullable: true,
          }),
        );
      }
      if (!internshipsTable.findColumnByName('academic_finalized_by')) {
        await queryRunner.addColumn(
          'internships',
          new TableColumn({
            name: 'academic_finalized_by',
            type: 'uuid',
            isNullable: true,
          }),
        );
      }
    }

    // 4. Extend document_types
    const docTypesTable = await queryRunner.getTable('document_types');
    if (docTypesTable && !docTypesTable.findColumnByName('display_order')) {
      await queryRunner.addColumn(
        'document_types',
        new TableColumn({
          name: 'display_order',
          type: 'int',
          default: 0,
        }),
      );
    }

    // 5. Create academic_resources table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS academic_resources (
        id uuid PRIMARY KEY,
        department_id uuid NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
        title varchar(255) NOT NULL,
        description text NULL,
        file_path varchar(500) NOT NULL,
        mime_type varchar(100) NOT NULL,
        size_bytes bigint NOT NULL,
        uploaded_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_academic_resources_department_id ON academic_resources(department_id);
    `);

    // 6. Extend employer_evaluations_method_enum
    try {
      await queryRunner.query(`
        ALTER TYPE employer_evaluations_method_enum ADD VALUE IF NOT EXISTS 'MANUAL_OVERRIDE';
      `);
    } catch {
      // Type might not be a postgres enum or already contains value
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS academic_resources;`);
    const departmentsTable = await queryRunner.getTable('departments');
    if (departmentsTable?.findColumnByName('head_full_name')) {
      await queryRunner.dropColumn('departments', 'head_full_name');
    }
    if (departmentsTable?.findColumnByName('head_title')) {
      await queryRunner.dropColumn('departments', 'head_title');
    }
    const dailyLogsTable = await queryRunner.getTable('daily_logs');
    if (dailyLogsTable?.findColumnByName('revision_requested')) {
      await queryRunner.dropColumn('daily_logs', 'revision_requested');
    }
    const internshipsTable = await queryRunner.getTable('internships');
    if (internshipsTable?.findColumnByName('academic_finalized_at')) {
      await queryRunner.dropColumn('internships', 'academic_finalized_at');
    }
    if (internshipsTable?.findColumnByName('academic_finalized_by')) {
      await queryRunner.dropColumn('internships', 'academic_finalized_by');
    }
    const docTypesTable = await queryRunner.getTable('document_types');
    if (docTypesTable?.findColumnByName('display_order')) {
      await queryRunner.dropColumn('document_types', 'display_order');
    }
  }
}
