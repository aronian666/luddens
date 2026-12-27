import { defineParams } from '@sveltejs/kit/params';

export const params = defineParams({
	reactionUnit: id => id === 'reacciones' || id === 'estequiometria' ? id : undefined,
	chemistryPath: id => id === 'gases' || id === 'soluciones' ? id : undefined
});
