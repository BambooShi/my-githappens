import ipaddress
import os


class AzureProbeHostMiddleware:
    """Rewrite Azure internal probe Host headers before ALLOWED_HOSTS checks."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        host = request.META.get('HTTP_X_FORWARDED_HOST') or request.META.get('HTTP_HOST', '')
        host_only = host.split(':', 1)[0]

        try:
            ip = ipaddress.ip_address(host_only)
            if ip.version == 4 and (ip.is_link_local or ip.is_unspecified):
                safe_host = (
                    os.environ.get('WEBSITE_HOSTNAME')
                    or request.META.get('SERVER_NAME')
                    or 'localhost'
                )
                request.META['HTTP_HOST'] = safe_host
                request.META['SERVER_NAME'] = safe_host
                if request.META.get('HTTP_X_FORWARDED_HOST'):
                    request.META['HTTP_X_FORWARDED_HOST'] = safe_host
        except ValueError:
            pass

        return self.get_response(request)