import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'owner@acme.test' }) @IsEmail() email: string;
  @ApiProperty({ example: 'demo1234' }) @IsString() @MinLength(6) password: string;
}

export class RegisterDto {
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(60) name: string;
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(100) password: string;
  @ApiProperty({ example: 'Initech' }) @IsString() @MinLength(2) @MaxLength(60) orgName: string;
}

export class SwitchOrgDto {
  @ApiProperty() @IsUUID() orgId: string;
}

export class OptionalOrg {
  @IsOptional() @IsUUID() orgId?: string;
}
