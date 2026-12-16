import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Role } from '../common/roles';

const ASSIGNABLE = [Role.Admin, Role.Member, Role.Viewer];

export class InviteDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(60) name: string;
  @ApiProperty({ enum: ASSIGNABLE }) @IsIn(ASSIGNABLE) role: Role;
  @ApiProperty({ required: false, description: 'Initial password when the user is new (demo only; production would email an invite link)' })
  @IsOptional() @IsString() @MinLength(8) password?: string;
}

export class UpdateRoleDto {
  @ApiProperty({ enum: ASSIGNABLE }) @IsIn(ASSIGNABLE) role: Role;
}
