
import Joi from 'joi';

export const envValidationSchema = Joi.object({
    NODE_ENV: Joi.string()
        .valid('development', 'production', 'test')
        .default('development'),

    PORT: Joi.number().port().default(3000),

    DATABASE_URL: Joi.string()
        .uri({
            scheme: ['postgres', 'postgresql'],
        })
        .required(),

    REDIS_HOST: Joi.string().default('localhost'),

    REDIS_PORT: Joi.number().port().default(6379),
});
