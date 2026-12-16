import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateDocDto {
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(120) title: string;
  @ApiProperty() @IsString() @MinLength(10) @MaxLength(20000) body: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(40) category?: string;
}
export class UpdateDocDto extends PartialType(CreateDocDto) {}
