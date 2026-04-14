import { IsNotEmpty, IsUrl } from 'class-validator';

export class CreateLinkDto {
  @IsUrl({ require_protocol: true })
  @IsNotEmpty()
  original_url!: string;
}
