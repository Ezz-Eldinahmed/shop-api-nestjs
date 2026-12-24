import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { vi } from 'vitest';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  const reflector = {
    getAllAndOverride: vi.fn(),
  };
  const guard = new RolesGuard(reflector as unknown as Reflector);

  function contextWithRole(role?: string) {
    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user: role ? { id: 'user-1', role } : undefined }),
      }),
    };
  }

  it('allows routes without role metadata', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(contextWithRole('customer') as never)).toBe(true);
  });

  it('allows a matching role', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);
    expect(guard.canActivate(contextWithRole('admin') as never)).toBe(true);
  });

  it('forbids a customer from an admin route', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);
    expect(() =>
      guard.canActivate(contextWithRole('customer') as never),
    ).toThrow(ForbiddenException);
  });
});
