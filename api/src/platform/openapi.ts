import { applyDecorators, type INestApplication, type Type } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiProperty,
  ApiPropertyOptional,
  ApiResponse,
  DocumentBuilder,
  SwaggerModule,
} from '@nestjs/swagger';
import type { OpenAPIObject } from '@nestjs/swagger';

export class FieldErrorView {
  @ApiProperty({ example: 'end_date' })
  field!: string;

  @ApiProperty({ example: 'Enter an end date.' })
  message!: string;
}

export class ErrorView {
  @ApiProperty({ example: 422 })
  statusCode!: number;

  @ApiProperty({ example: 'Some fields need attention.' })
  message!: string;

  @ApiPropertyOptional({ type: [FieldErrorView], description: 'Every bad field, for 422 only' })
  errors?: FieldErrorView[];
}

const MEANING = {
  401: 'Not signed in, or the sign-in has expired',
  403: 'The role is not allowed to do this',
  404: 'Missing, or outside what the caller may see',
  409: 'Conflicts with what is saved',
  422: 'One or more fields are wrong',
  500: 'Something went wrong',
} as const;

/** Documents the error answers of a route. */
export const ApiErrors = (...codes: (keyof typeof MEANING)[]) =>
  applyDecorators(
    ...codes.map((status) =>
      ApiResponse({ status, description: MEANING[status], type: ErrorView }),
    ),
  );

/** Documents a route that needs a token. */
export const ApiSignedIn = (...codes: (keyof typeof MEANING)[]) =>
  applyDecorators(ApiBearerAuth(), ApiErrors(401, ...codes));

/** The class of a page of items, for the API document. */
export function PageOf<T>(item: Type<T>): Type<{ items: T[] }> {
  class PageView {
    @ApiProperty({ type: [item] })
    items!: T[];

    @ApiProperty({ example: 1 })
    page!: number;

    @ApiProperty({ example: 20 })
    page_size!: number;

    @ApiProperty({ example: 1 })
    total!: number;
  }
  Object.defineProperty(PageView, 'name', { value: `${item.name.replace(/View$/, '')}Page` });
  return PageView;
}

export function buildDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Acme Textiles Leave API')
    .setDescription(
      'Dates are YYYY-MM-DD in Asia/Dhaka; times are UTC. The weekend is Friday and Saturday.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  return SwaggerModule.createDocument(app, config, {
    operationIdFactory: (_controller, method) => method,
  });
}
