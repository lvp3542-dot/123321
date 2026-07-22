import { Controller, Post, Body, UseGuards } from '@nestjs/common'
import { ImportService } from './import.service'
import { AdminGuard } from '../auth/admin.guard'

@Controller('import')
export class ImportController {
  constructor(private readonly importService: ImportService) {}

  @Post('hazards')
  @UseGuards(AdminGuard)
  async importHazards(@Body() body: { userId: string; data: any[] }) {
    return this.importService.importHazards(body.userId, body.data)
  }

  @Post('trainings')
  @UseGuards(AdminGuard)
  async importTrainings(@Body() body: { userId: string; data: any[] }) {
    return this.importService.importTrainings(body.userId, body.data)
  }
}