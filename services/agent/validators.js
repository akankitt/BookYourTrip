const Joi = require('joi');
const schema = Joi.object({ tool: Joi.string().valid('search','reserve','confirm','cancel','none').required(), params: Joi.object().required(), explain: Joi.string().allow('').required() });
function validateLLMOutput(txt){
  try{ const obj = JSON.parse(txt); const {error,value} = schema.validate(obj); return { valid: !error, value, error }; } catch(e){ return { valid:false, error:e.message }; }
}
module.exports = { validateLLMOutput };
