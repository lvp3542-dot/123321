"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
const WX_APPID = process.env.WX_APPID || '';
const WX_SECRET = process.env.WX_SECRET || '';
const ADMIN_OPENIDS = (process.env.ADMIN_OPENIDS || '').split(',').filter(id => id.trim());
let AuthService = class AuthService {
    async wxLogin(code) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const openid = await this.getWxOpenid(code);
        const { data: existingProfile, error: queryError } = await client
            .from('profiles')
            .select('*')
            .eq('openid', openid)
            .maybeSingle();
        if (queryError) {
            console.error('Query profile error:', queryError);
        }
        if (!existingProfile) {
            const isAdminUser = ADMIN_OPENIDS.includes(openid);
            const { data: newProfile, error: createError } = await client
                .from('profiles')
                .insert({
                openid,
                nick_name: '微信用户',
                is_admin: isAdminUser,
            })
                .select()
                .single();
            if (createError) {
                console.error('Create profile error:', createError);
                throw new common_1.BadRequestException('创建用户失败: ' + createError.message);
            }
            await this.giftNewUserCredits(newProfile.id, openid);
            return {
                userId: newProfile.id,
                isNewUser: true,
                nickName: newProfile.nick_name,
                avatarUrl: newProfile.avatar_url,
                isAdmin: isAdminUser,
                openid: openid,
                credits: 500,
            };
        }
        const isAdminUser = ADMIN_OPENIDS.includes(openid);
        if (isAdminUser && !existingProfile.is_admin) {
            await client
                .from('profiles')
                .update({ is_admin: true })
                .eq('id', existingProfile.id);
            console.log(`用户 ${openid} 已更新为管理员`);
        }
        const { data: creditData } = await client
            .from('user_credits')
            .select('balance')
            .eq('user_id', existingProfile.id)
            .maybeSingle();
        return {
            userId: existingProfile.id,
            isNewUser: false,
            nickName: existingProfile.nick_name,
            avatarUrl: existingProfile.avatar_url,
            isAdmin: isAdminUser || existingProfile.is_admin || false,
            openid: openid,
            credits: creditData?.balance || 0,
        };
    }
    async updateProfile(userId, nickName) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data, error } = await client
            .from('profiles')
            .update({ nick_name: nickName })
            .eq('id', userId)
            .select()
            .single();
        if (error) {
            throw new common_1.BadRequestException('更新失败: ' + error.message);
        }
        return {
            userId: data.id,
            nickName: data.nick_name,
        };
    }
    async uploadAvatar(userId, file) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const fileName = `avatars/${userId}/${Date.now()}_${file.originalname}`;
        const { data: uploadData, error: uploadError } = await client.storage
            .from('avatars')
            .upload(fileName, file.buffer, {
            contentType: file.mimetype,
            upsert: true,
        });
        if (uploadError) {
            throw new common_1.BadRequestException('头像上传失败: ' + uploadError.message);
        }
        const { data: urlData } = client.storage
            .from('avatars')
            .getPublicUrl(uploadData.path);
        const avatarUrl = urlData.publicUrl;
        await client
            .from('profiles')
            .update({ avatar_url: avatarUrl })
            .eq('id', userId);
        return {
            avatarUrl,
        };
    }
    async getWxOpenid(code) {
        if (!WX_APPID || !WX_SECRET) {
            console.warn('微信配置未设置，使用 code 作为模拟 openid');
            return `mock_openid_${code}`;
        }
        const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${WX_APPID}&secret=${WX_SECRET}&js_code=${code}&grant_type=authorization_code`;
        console.log('Calling WeChat API with APPID:', WX_APPID);
        const response = await fetch(url);
        const data = await response.json();
        console.log('WeChat API response:', JSON.stringify(data));
        if (data.errcode) {
            console.error('微信登录错误:', data);
            throw new common_1.UnauthorizedException('微信登录失败: ' + data.errmsg);
        }
        return data.openid;
    }
    async giftNewUserCredits(userId, openid) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data: existingGift } = await client
            .from('credit_logs')
            .select('*')
            .eq('description', `新用户赠送（openid: ${openid}）`)
            .maybeSingle();
        if (existingGift) {
            console.log('该 openid 已获得新用户赠送，跳过');
            return;
        }
        await client.from('user_credits').upsert({
            user_id: userId,
            balance: 500,
        }, { onConflict: 'user_id' });
        await client.from('credit_logs').insert({
            user_id: userId,
            type: 'new_user_gift',
            amount: 500,
            description: `新用户赠送（openid: ${openid}）`,
        });
    }
    async verifyUser(userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data, error } = await client
            .from('profiles')
            .select('id')
            .eq('id', userId)
            .maybeSingle();
        return !!data;
    }
    async getUserInfo(userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data: profile, error: profileError } = await client
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .maybeSingle();
        if (profileError || !profile) {
            throw new common_1.UnauthorizedException('用户不存在');
        }
        const { data: creditData } = await client
            .from('user_credits')
            .select('balance')
            .eq('user_id', userId)
            .maybeSingle();
        return {
            userId: profile.id,
            nickName: profile.nick_name,
            avatarUrl: profile.avatar_url,
            isAdmin: profile.is_admin || false,
            openid: profile.openid,
            credits: creditData?.balance || 0,
        };
    }
    async checkAdmin(userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data, error } = await client
            .from('profiles')
            .select('is_admin')
            .eq('id', userId)
            .maybeSingle();
        return data?.is_admin === true;
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)()
], AuthService);
//# sourceMappingURL=auth.service.js.map