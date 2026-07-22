import { Controller, Post, Get, Body, Query, Param, Delete, UseGuards } from '@nestjs/common';
import { ExemptionService } from './exemption.service';
import { AdminGuard } from '../auth/admin.guard';

@Controller('exemption')
export class ExemptionController {
  constructor(private exemptionService: ExemptionService) {}

  // 用户查看免责条款列表
  @Get('list')
  async getExemptionList() {
    try {
      const exemptions = await this.exemptionService.getExemptionList();
      return {
        code: 200,
        msg: '查询成功',
        data: exemptions,
      };
    } catch (error) {
      console.error('查询免责条款失败:', error);
      return {
        code: 500,
        msg: '查询失败',
        data: null,
      };
    }
  }

  // 管理员发布免责条款
  @Post('publish')
  @UseGuards(AdminGuard)
  async publishExemption(
    @Body() body: { title: string; content: string; effectiveDate: string; expireDate?: string }
  ) {
    try {
      const exemption = await this.exemptionService.publishExemption(
        body.title,
        body.content,
        body.effectiveDate,
        body.expireDate
      );
      return {
        code: 200,
        msg: '发布成功',
        data: exemption,
      };
    } catch (error) {
      console.error('发布免责条款失败:', error);
      return {
        code: 500,
        msg: '发布失败',
        data: null,
      };
    }
  }

  // 管理员更新免责条款
  @Post('update')
  @UseGuards(AdminGuard)
  async updateExemption(
    @Body() body: { exemptionId: number; title?: string; content?: string; status?: string }
  ) {
    try {
      const exemption = await this.exemptionService.updateExemption(
        body.exemptionId,
        {
          title: body.title,
          content: body.content,
          status: body.status,
        }
      );
      return {
        code: 200,
        msg: '更新成功',
        data: exemption,
      };
    } catch (error) {
      console.error('更新免责条款失败:', error);
      return {
        code: 500,
        msg: '更新失败',
        data: null,
      };
    }
  }

  // 管理员删除免责条款
  @Delete(':id')
  @UseGuards(AdminGuard)
  async deleteExemption(@Param('id') id: number) {
    try {
      await this.exemptionService.deleteExemption(id);
      return {
        code: 200,
        msg: '删除成功',
        data: null,
      };
    } catch (error) {
      console.error('删除免责条款失败:', error);
      return {
        code: 500,
        msg: '删除失败',
        data: null,
      };
    }
  }

  // 管理员查看所有免责条款（包含已停用的）
  @Get('all')
  @UseGuards(AdminGuard)
  async getAllExemptions(
    @Query('userId') userId: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20
  ) {
    try {
      const result = await this.exemptionService.getAllExemptions(page, limit);
      return {
        code: 200,
        msg: '查询成功',
        data: result,
      };
    } catch (error) {
      console.error('查询免责条款失败:', error);
      return {
        code: 500,
        msg: '查询失败',
        data: null,
      };
    }
  }
}