import { applyDecorators, type INestApplication } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiProperty,
  ApiPropertyOptional,
  ApiResponse,
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';

export class FieldErrorView {
  @ApiProperty({ example: 'phone' })
  field!: string;

  @ApiProperty({ example: 'Enter a Bangladesh mobile number, such as 01711000000.' })
  message!: string;
}

export class ErrorView {
  @ApiProperty({ example: 422 })
  statusCode!: number;

  @ApiProperty({ example: 'INVALID_FIELDS', description: 'A fixed word for programs' })
  code!: string;

  @ApiProperty({ example: 'Some fields need attention.', description: 'Plain words for people' })
  message!: string;

  @ApiPropertyOptional({ type: [FieldErrorView], description: 'Each wrong field' })
  fields?: FieldErrorView[];

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'With PHONE_SAVED, and only for the owner: the lead that has the phone',
  })
  leadId?: string;
}

const MEANING = {
  401: 'Not signed in, or the sign-in is wrong or too old',
  403: 'Only the owner may do this',
  404: 'The lead does not exist, or the caller may not see it',
  409: 'The lead does not allow it now: LEAD_CLOSED, LEAD_CHANGED, STEP_NOT_ALLOWED or PHONE_SAVED',
  422: 'One or more fields are missing or not valid',
  429: 'Too many wrong sign-ins for this email',
  500: 'Something went wrong',
} as const;

type ErrorStatus = keyof typeof MEANING;

/** Describes the error answers of a route. */
export const ApiErrors = (...statuses: ErrorStatus[]) =>
  applyDecorators(
    ...[...statuses, 500 as const].map((status) =>
      ApiResponse({ status, description: MEANING[status], type: ErrorView }),
    ),
  );

/** Describes a route that needs a token. */
export const ApiSignedIn = (...statuses: ErrorStatus[]) =>
  applyDecorators(ApiBearerAuth(), ApiErrors(401, ...statuses));

export function buildDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('CRM Module 1: Leads and Pipeline')
    .setDescription(
      'The API of Acme Blooms. Times are in UTC; days are counted in Asia/Dhaka. Amounts are whole taka.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  return SwaggerModule.createDocument(app, config, {
    operationIdFactory: (_controller, method) => method,
  });
}
