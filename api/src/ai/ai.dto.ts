import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';

class TurnDto {
  @IsIn(['user', 'assistant']) role: 'user' | 'assistant';
  @IsString() @MaxLength(4000) content: string;
}

export class ChatDto {
  @ApiProperty({ example: 'What is our refund policy?' }) @IsString() @MinLength(2) @MaxLength(1000) question: string;
  @ApiProperty({ required: false, type: [TurnDto] })
  @IsOptional() @IsArray() @ArrayMaxSize(10) @ValidateNested({ each: true }) @Type(() => TurnDto) history?: TurnDto[];
}
