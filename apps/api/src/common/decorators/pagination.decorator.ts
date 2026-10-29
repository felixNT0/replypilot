import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const Pagination = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): PaginationQuery => {
    const request = ctx.switchToHttp().getRequest();
    const query = request.query;

    return {
      page: query.page ? parseInt(query.page as string, 10) : 1,
      limit: query.limit ? parseInt(query.limit as string, 10) : 10,
      sortBy: query.sortBy as string,
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
    };
  },
);
