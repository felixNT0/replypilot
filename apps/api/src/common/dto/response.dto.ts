import { ApiProperty } from "@nestjs/swagger";

export class ResponseDto<T> {
  @ApiProperty()
  success: boolean;

  @ApiProperty()
  data: T;

  @ApiProperty({ required: false })
  message?: string;

  @ApiProperty({ required: false })
  error?: string;

  constructor(success: boolean, data: T, message?: string, error?: string) {
    this.success = success;
    this.data = data;
    this.message = message;
    this.error = error;
  }

  static ok<T>(data: T, message?: string): ResponseDto<T> {
    return new ResponseDto(true, data, message);
  }

  static error<T>(error: string, data?: T): ResponseDto<T> {
    return new ResponseDto(false, data || ({} as T), undefined, error);
  }
}

export class PaginationDto {
  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  total: number;

  @ApiProperty()
  totalPages: number;

  constructor(page: number, limit: number, total: number) {
    this.page = page;
    this.limit = limit;
    this.total = total;
    this.totalPages = Math.ceil(total / limit);
  }
}

export class PaginatedResponseDto<T> {
  @ApiProperty()
  success: boolean;

  @ApiProperty()
  data: T[];

  @ApiProperty({ required: false })
  message?: string;

  @ApiProperty({ required: false })
  error?: string;

  @ApiProperty()
  pagination: PaginationDto;

  constructor(
    success: boolean,
    data: T[],
    pagination: PaginationDto,
    message?: string,
    error?: string,
  ) {
    this.success = success;
    this.data = data;
    this.message = message;
    this.error = error;
    this.pagination = pagination;
  }

  static ok<T>(
    data: T[],
    pagination: PaginationDto,
    message?: string,
  ): PaginatedResponseDto<T> {
    return new PaginatedResponseDto(true, data, pagination, message);
  }

  static error<T>(
    error: string,
    data: T[] = [],
    pagination?: PaginationDto,
  ): PaginatedResponseDto<T> {
    return new PaginatedResponseDto(
      false,
      data,
      pagination || new PaginationDto(1, 10, 0),
      undefined,
      error,
    );
  }
}
