import { Injectable, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IDueInternshipActivationRepository } from '../../application/ports/due-internship-activation-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import {
  formatInstitutionalDateOnly,
} from '../../domain/policies/internship-date-range';

@Injectable()
export class TypeOrmDueInternshipActivationRepository
  implements IDueInternshipActivationRepository
{
  constructor(@Optional() private readonly dataSource?: DataSource) {}

  async activateDueInternships(
    now: Date,
    studentId?: string,
  ): Promise<string[]> {
    if (!this.dataSource) {
      return [];
    }

    const todayStr = formatInstitutionalDateOnly(now);

    return this.dataSource.transaction(async (manager) => {
      const rows = (await manager.query(
        `
        WITH due AS (
          SELECT i.id
          FROM internships i
          INNER JOIN sgk_tracking s ON s.internship_id = i.id
          WHERE i.status = $1
            AND s.status = $2
            AND i.start_date <= $3::date
            AND ($4::uuid IS NULL OR i.student_id = $4::uuid)
          FOR UPDATE OF i SKIP LOCKED
        ),
        updated AS (
          UPDATE internships i
          SET status = $5, updated_at = $6
          FROM due
          WHERE i.id = due.id
          RETURNING i.id
        ),
        inserted_history AS (
          INSERT INTO internship_status_history (
            id, internship_id, from_status, to_status, reason, changed_by, changed_at
          )
          SELECT
            gen_random_uuid(),
            id,
            $7::text::internship_status_history_from_status_enum,
            $8::text::internship_status_history_to_status_enum,
            'SGK aktif ve staj başlangıç tarihi geldiği için otomatik başlatıldı.',
            NULL,
            $6
          FROM updated
        )
        SELECT id FROM updated
        `,
        [
          InternshipStatus.APPROVED_PENDING_SGK,
          SgkStatus.ACTIVE,
          todayStr,
          studentId ?? null,
          InternshipStatus.ONGOING,
          now,
          InternshipStatus.APPROVED_PENDING_SGK,
          InternshipStatus.ONGOING,
        ],
      )) as Array<{ id: string }>;

      return rows.map((row) => row.id);
    });
  }
}
