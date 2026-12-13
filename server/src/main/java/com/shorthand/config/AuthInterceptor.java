package com.shorthand.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class AuthInterceptor implements HandlerInterceptor {
    private final TokenStore tokenStore;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String uri = request.getRequestURI();
        boolean admin = request.getRequestURI().startsWith("/api/admin");
        String token = request.getHeader("Authorization");
        if (token != null && token.startsWith("Bearer ")) {
            token = token.substring(7);
        }
        Long id = admin ? tokenStore.getAdmin(token) : tokenStore.getUser(token);
        if (id == null) {
            if (!admin && isPublicRead(request.getMethod(), uri)) {
                return true;
            }
            write401(response);
            return false;
        }
        request.setAttribute(admin ? "adminId" : "userId", id);
        return true;
    }

    private boolean isPublicRead(String method, String uri) {
        if (!"GET".equalsIgnoreCase(method)) {
            return false;
        }
        return uri.equals("/api/wordbooks")
                || uri.equals("/api/announcements")
                || uri.matches("^/api/wordbooks/\\d+/words(/\\d+)?$");
    }

    private void write401(HttpServletResponse response) throws IOException {
        response.setStatus(401);
        response.setCharacterEncoding("UTF-8");
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"code\":401,\"message\":\"未登录或登录已过期\",\"data\":null}");
    }
}
