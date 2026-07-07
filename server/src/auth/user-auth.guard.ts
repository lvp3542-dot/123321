import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

// 用户登录守卫 - 验证用户身份
// 适用场景：需要用户登录才能访问的接口
@Injectable()
export class UserAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    
    // 从query或body获取userId
    const userId = request.query.userId || request.body?.userId;
    
    if (!userId) {
      throw new HttpException(
        {
          code: 401,
          msg: '未登录，请先登录',
          data: null,
        },
        HttpStatus.UNAUTHORIZED,
      );
    }
    
    // 验证userId格式（UUID格式）
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(userId)) {
      throw new HttpException(
        {
          code: 401,
          msg: '用户ID格式无效',
          data: null,
        },
        HttpStatus.UNAUTHORIZED,
      );
    }
    
    // 将userId注入到request中供后续使用
    request.userId = userId;
    
    return true;
  }
}