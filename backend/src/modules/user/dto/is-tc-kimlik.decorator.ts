import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';
import { isValidTcKimlik } from '../../../domain/policies/tc-kimlik.validator';

export function IsTcKimlik(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isTcKimlik',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          return typeof value === 'string' && isValidTcKimlik(value);
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be a valid 11-digit Turkish identity number`;
        },
      },
    });
  };
}
