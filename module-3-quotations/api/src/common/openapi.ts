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
import { FIELD_CODES, REFUSAL_CODES, type FieldCode, type RefusalCode } from './errors.js';

/** The id in an address. */
export const ID = { name: 'id', format: 'uuid' };

export class FieldErrorView {
  @ApiProperty({ example: 'phone' })
  field!: string;

  @ApiProperty({ enum: Object.keys(FIELD_CODES), enumName: 'FieldCode', example: 'NOT_A_PHONE' })
  code!: FieldCode;

  @ApiProperty({ example: 'Enter a Bangladesh phone number, such as 01711000000.' })
  message!: string;
}

export class ErrorView {
  @ApiProperty({ example: 422 })
  statusCode!: number;

  @ApiProperty({
    enum: REFUSAL_CODES,
    enumName: 'ErrorCode',
    example: 'INVALID_FIELDS',
    description: 'A fixed word for programs',
  })
  code!: RefusalCode;

  @ApiProperty({ example: 'Some fields need attention.', description: 'Plain words for people' })
  message!: string;

  @ApiPropertyOptional({ type: [FieldErrorView], description: 'Each wrong field' })
  fields?: FieldErrorView[];
}

const MEANING = {
  401: 'Not signed in, or the sign-in is wrong or has ended',
  403: 'This role may never do this',
  404: 'It does not exist, or the caller may not see it',
  409: 'It cannot be done as things are now; the code says why',
  422: 'One or more fields are missing or not valid',
  429: 'Too many wrong passwords or codes',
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
    .setTitle('CRM Module 3: Quotations')
    .setDescription(
      'The API of Acme Furniture. Money is in whole taka. Times are in UTC; days and months are those of Asia/Dhaka.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  return SwaggerModule.createDocument(app, config, {
    operationIdFactory: (_controller, method) => method,
  });
}
