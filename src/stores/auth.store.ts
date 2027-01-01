import {defineStore} from 'pinia';
import {ref, computed} from 'vue';
import {jwtDecode} from 'jwt-decode';
import {authApi} from '@/api/auth.api';
import {userApi} from '@/api/user.api';
import {accessToken, tokenStorage} from '@/utils/token';
import {router} from '@/router';
import {ability, defineRulesFor} from '@/plugins/casl';
import {
  Role,
  type UserProfile,
  type JwtPayload,
  type LoginDto,
  type RegisterDto,
} from '@/types/auth.types';
import {RouteName} from '@/router/route-names';

export const useAuthStore = defineStore('auth', () => {
  // State
  const user = ref<UserProfile | null>(null);
  const isLoading = ref<boolean>(false);
  const isInitialized = ref<boolean>(false);

  // Getters
  const isAuthenticated = computed<boolean>(() => !!accessToken.value);

  const currentRole = computed<Role | null>(() => {
    if (user.value) return user.value.role;
    if (accessToken.value) {
      try {
        const decoded = jwtDecode<JwtPayload>(accessToken.value);
        return decoded.role;
      } catch {
        return null;
      }
    }
    return null;
  });

  const isAdmin = computed<boolean>(() => currentRole.value === Role.ADMIN);
  const isModerator = computed<boolean>(
    () => currentRole.value === Role.ADMIN || currentRole.value === Role.MODERATOR,
  );
  const isChef = computed<boolean>(
    () =>
      currentRole.value === Role.ADMIN ||
      currentRole.value === Role.MODERATOR ||
      currentRole.value === Role.CHEF,
  );

  const displayName = computed<string>(() => {
    if (!user.value) return '';
    return user.value.profile?.username || user.value.email.split('@')[0];
  });

  const avatarUrl = computed<string | null>(() => {
    if (!user.value) return null;
    return user.value.profile?.avatarUrl ?? null;
  });

  const hasRole = (role: Role | Role[]): boolean => {
    if (!currentRole.value) return false;
    if (Array.isArray(role)) {
      return role.includes(currentRole.value);
    }
    return currentRole.value === role;
  };

  const syncCaslRules = (userData: UserProfile | null) => {
    if (userData) {
      ability.update(defineRulesFor({id: userData.id, role: userData.role}));
    } else {
      ability.update(defineRulesFor(null));
    }
  };

  // Actions
  const setUser = (userData: UserProfile | null) => {
    user.value = userData;
    syncCaslRules(userData);
  };

  const setAuthData = (token: string) => {
    tokenStorage.setAccessToken(token);
  };

  const login = async (dto: LoginDto): Promise<void> => {
    isLoading.value = true;
    try {
      const data = await authApi.login(dto);
      setAuthData(data.accessToken);
      await fetchProfile();
    } finally {
      isLoading.value = false;
    }
  };

  const register = async (dto: RegisterDto): Promise<void> => {
    isLoading.value = true;
    try {
      const data = await authApi.register(dto);
      setAuthData(data.accessToken);
      await fetchProfile();
    } finally {
      isLoading.value = false;
    }
  };

  const fetchProfile = async (): Promise<void> => {
    if (!accessToken.value) return;
    const profile = await userApi.getProfile();
    setUser(profile);
  };

  const logout = async (): Promise<void> => {
    try {
      if (accessToken.value) {
        await authApi.logout();
      }
    } catch {
      // Игнорируем сетевые ошибки при выходе
    } finally {
      user.value = null;
      accessToken.value = null;
      tokenStorage.clearTokens();
      syncCaslRules(null);
      void router.push({name: RouteName.login});
    }
  };

  const initAuth = async (): Promise<void> => {
    if (isInitialized.value) return;

    try {
      // Cookie есть → получим access; гость → 401, это нормальный путь
      const data = await authApi.refresh();
      setAuthData(data.accessToken);
      await fetchProfile();
    } catch {
      tokenStorage.clearTokens();
      setUser(null);
    } finally {
      isInitialized.value = true;
    }
  };

  return {
    // State
    user,
    accessToken,
    isLoading,
    isInitialized,
    // Getters
    isAuthenticated,
    currentRole,
    isAdmin,
    isModerator,
    isChef,
    displayName,
    avatarUrl,
    hasRole,
    // Actions
    login,
    register,
    fetchProfile,
    logout,
    initAuth,
    setAuthData,
    setUser,
  };
});
