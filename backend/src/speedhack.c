#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <sys/time.h>
#include <dlfcn.h>
#include <pthread.h>
#include <string.h>
#include <unistd.h>
#include <link.h>
#include "plthook.h"

// Global config
static double current_speed_factor = 1.0;
static int initialized = 0;
static char config_file_path[256] = {0};

static pthread_mutex_t time_mutex = PTHREAD_MUTEX_INITIALIZER;

static struct timespec base_realtime;
static struct timespec base_fake_realtime;

static struct timespec base_monotonic;
static struct timespec base_fake_monotonic;

static struct timeval base_timeval;
static struct timeval base_fake_timeval;

static time_t base_time_val;
static time_t base_fake_time_val;

static int (*orig_clock_gettime)(clockid_t, struct timespec *) = NULL;
static int (*orig_gettimeofday)(struct timeval *, void *) = NULL;
static time_t (*orig_time)(time_t *) = NULL;

static void update_bases(double new_speed) {
    if (new_speed == current_speed_factor) return;
    
    pthread_mutex_lock(&time_mutex);
    
    struct timespec now_real, now_mono;
    struct timeval now_tv;
    time_t now_t;
    
    if (orig_clock_gettime) {
        orig_clock_gettime(CLOCK_REALTIME, &now_real);
        orig_clock_gettime(CLOCK_MONOTONIC, &now_mono);
        
        // Update realtime fake base
        double diff_real = (now_real.tv_sec - base_realtime.tv_sec) + (now_real.tv_nsec - base_realtime.tv_nsec) / 1e9;
        diff_real *= current_speed_factor;
        base_fake_realtime.tv_sec += (time_t)diff_real;
        base_fake_realtime.tv_nsec += (long)((diff_real - (long)diff_real) * 1e9);
        if (base_fake_realtime.tv_nsec >= 1000000000) {
            base_fake_realtime.tv_sec += 1;
            base_fake_realtime.tv_nsec -= 1000000000;
        } else if (base_fake_realtime.tv_nsec < 0) {
            base_fake_realtime.tv_sec -= 1;
            base_fake_realtime.tv_nsec += 1000000000;
        }
        base_realtime = now_real;
        
        // Update monotonic fake base
        double diff_mono = (now_mono.tv_sec - base_monotonic.tv_sec) + (now_mono.tv_nsec - base_monotonic.tv_nsec) / 1e9;
        diff_mono *= current_speed_factor;
        base_fake_monotonic.tv_sec += (time_t)diff_mono;
        base_fake_monotonic.tv_nsec += (long)((diff_mono - (long)diff_mono) * 1e9);
        if (base_fake_monotonic.tv_nsec >= 1000000000) {
            base_fake_monotonic.tv_sec += 1;
            base_fake_monotonic.tv_nsec -= 1000000000;
        } else if (base_fake_monotonic.tv_nsec < 0) {
            base_fake_monotonic.tv_sec -= 1;
            base_fake_monotonic.tv_nsec += 1000000000;
        }
        base_monotonic = now_mono;
    }
    
    if (orig_gettimeofday) {
        orig_gettimeofday(&now_tv, NULL);
        double diff_tv = (now_tv.tv_sec - base_timeval.tv_sec) + (now_tv.tv_usec - base_timeval.tv_usec) / 1e6;
        diff_tv *= current_speed_factor;
        base_fake_timeval.tv_sec += (time_t)diff_tv;
        base_fake_timeval.tv_usec += (suseconds_t)((diff_tv - (long)diff_tv) * 1e6);
        if (base_fake_timeval.tv_usec >= 1000000) {
            base_fake_timeval.tv_sec += 1;
            base_fake_timeval.tv_usec -= 1000000;
        } else if (base_fake_timeval.tv_usec < 0) {
            base_fake_timeval.tv_sec -= 1;
            base_fake_timeval.tv_usec += 1000000;
        }
        base_timeval = now_tv;
    }
    
    if (orig_time) {
        now_t = orig_time(NULL);
        double diff_t = difftime(now_t, base_time_val) * current_speed_factor;
        base_fake_time_val += (time_t)diff_t;
        base_time_val = now_t;
    }
    
    current_speed_factor = new_speed;
    pthread_mutex_unlock(&time_mutex);
}

static void* config_reader_thread(void* arg) {
    while (1) {
        FILE *f = fopen(config_file_path, "r");
        if (f) {
            double new_speed = 1.0;
            if (fscanf(f, "%lf", &new_speed) == 1) {
                if (new_speed > 0.0) {
                    update_bases(new_speed);
                }
            }
            fclose(f);
        }
        usleep(500000); // Check every 500ms
    }
    return NULL;
}

static void init_speedhack() {
    if (initialized) return;

    orig_clock_gettime = dlsym(RTLD_NEXT, "clock_gettime");
    orig_gettimeofday = dlsym(RTLD_NEXT, "gettimeofday");
    orig_time = dlsym(RTLD_NEXT, "time");

    char *env_speed = getenv("SPEED_FACTOR");
    if (env_speed) {
        current_speed_factor = atof(env_speed);
        if (current_speed_factor <= 0.0) current_speed_factor = 1.0;
    }

    if (orig_clock_gettime) {
        orig_clock_gettime(CLOCK_REALTIME, &base_realtime);
        base_fake_realtime = base_realtime;
        orig_clock_gettime(CLOCK_MONOTONIC, &base_monotonic);
        base_fake_monotonic = base_monotonic;
    }
    if (orig_gettimeofday) {
        orig_gettimeofday(&base_timeval, NULL);
        base_fake_timeval = base_timeval;
    }
    if (orig_time) {
        base_time_val = orig_time(NULL);
        base_fake_time_val = base_time_val;
    }

    initialized = 1;

    char *app_id = getenv("SPEEDHACK_APPID");
    if (app_id) {
        snprintf(config_file_path, sizeof(config_file_path), "/tmp/decky_speedhack_%s", app_id);
        
        pthread_t tid;
        pthread_create(&tid, NULL, config_reader_thread, NULL);
        pthread_detach(tid);
    }
}

// ==============================================================================
// GDB Injection / PLTHook Logic
// ==============================================================================

// Forward declarations for the exported functions so we can hook them
int clock_gettime(clockid_t clk_id, struct timespec *tp);
int gettimeofday(struct timeval *tv, void *tz);
time_t time(time_t *tloc);

static int install_hook_callback(struct dl_phdr_info *info, size_t size, void *data) {
    plthook_t *plthook;
    // Skip hooking our own library to prevent infinite recursion
    if (strstr(info->dlpi_name, "speedhack.so")) {
        return 0;
    }
    
    if (plthook_open_by_address(&plthook, (void *)info->dlpi_addr) == 0) {
        void *old_cg = NULL, *old_gtod = NULL, *old_time = NULL;
        
        plthook_replace(plthook, "clock_gettime", (void*)clock_gettime, &old_cg);
        plthook_replace(plthook, "gettimeofday", (void*)gettimeofday, &old_gtod);
        plthook_replace(plthook, "time", (void*)time, &old_time);
        
        // Save the real function pointers if we found them and haven't set them yet
        // (RTLD_NEXT might fail in dlopen, so this is a reliable fallback)
        if (old_cg && !orig_clock_gettime) orig_clock_gettime = old_cg;
        if (old_gtod && !orig_gettimeofday) orig_gettimeofday = old_gtod;
        if (old_time && !orig_time) orig_time = old_time;

        plthook_close(plthook);
    }
    return 0; // Continue iteration
}

// This function runs automatically when the library is loaded (e.g. via dlopen/GDB)
__attribute__((constructor)) static void speedhack_inject_init() {
    // Determine if we were injected dynamically (not via LD_PRELOAD)
    // LD_PRELOAD usually happens before main(), dlopen happens after.
    // If we are injected dynamically, we must hook PLTs.
    dl_iterate_phdr(install_hook_callback, NULL);
    
    // We can also start the config reader thread immediately if SPEEDHACK_APPID is not set,
    // but the python backend will set the environment variable?
    // GDB injection doesn't inherit environment easily if the process is already running!
    // So we need a way to pass the APP_ID. 
    // We can just read the app ID from the process's own environment or Steam runtime?
    // Or simpler: The python script creates a file /tmp/decky_speedhack_inject_pid_<PID> containing the APPID
    // Let's check for it.
    char pid_file[256];
    snprintf(pid_file, sizeof(pid_file), "/tmp/decky_speedhack_inject_pid_%d", getpid());
    FILE *f = fopen(pid_file, "r");
    if (f) {
        char app_id_str[64] = {0};
        if (fscanf(f, "%63s", app_id_str) == 1) {
            snprintf(config_file_path, sizeof(config_file_path), "/tmp/decky_speedhack_%s", app_id_str);
            if (!initialized) init_speedhack(); // Will set base times
            
            pthread_t tid;
            pthread_create(&tid, NULL, config_reader_thread, NULL);
            pthread_detach(tid);
        }
        fclose(f);
        // Clean up the temp file
        unlink(pid_file);
    }
}

int clock_gettime(clockid_t clk_id, struct timespec *tp) {
    if (!initialized) init_speedhack();
    
    int res = orig_clock_gettime(clk_id, tp);
    if (res != 0) return res;

    pthread_mutex_lock(&time_mutex);
    
    struct timespec *base_real = NULL;
    struct timespec *base_fake = NULL;
    
    if (clk_id == CLOCK_REALTIME) { base_real = &base_realtime; base_fake = &base_fake_realtime; }
    else if (clk_id == CLOCK_MONOTONIC) { base_real = &base_monotonic; base_fake = &base_fake_monotonic; }

    if (base_real && base_fake) {
        double diff = (tp->tv_sec - base_real->tv_sec) + (tp->tv_nsec - base_real->tv_nsec) / 1e9;
        diff *= current_speed_factor;
        
        tp->tv_sec = base_fake->tv_sec + (time_t)diff;
        tp->tv_nsec = base_fake->tv_nsec + (long)((diff - (long)diff) * 1e9);
        
        if (tp->tv_nsec >= 1000000000) {
            tp->tv_sec += 1;
            tp->tv_nsec -= 1000000000;
        } else if (tp->tv_nsec < 0) {
            tp->tv_sec -= 1;
            tp->tv_nsec += 1000000000;
        }
    }
    
    pthread_mutex_unlock(&time_mutex);
    return res;
}

int gettimeofday(struct timeval *tv, void *tz) {
    if (!initialized) init_speedhack();
    
    int res = orig_gettimeofday(tv, tz);
    if (res != 0) return res;

    pthread_mutex_lock(&time_mutex);

    double diff = (tv->tv_sec - base_timeval.tv_sec) + (tv->tv_usec - base_timeval.tv_usec) / 1e6;
    diff *= current_speed_factor;

    tv->tv_sec = base_fake_timeval.tv_sec + (time_t)diff;
    tv->tv_usec = base_fake_timeval.tv_usec + (suseconds_t)((diff - (long)diff) * 1e6);

    if (tv->tv_usec >= 1000000) {
        tv->tv_sec += 1;
        tv->tv_usec -= 1000000;
    } else if (tv->tv_usec < 0) {
        tv->tv_sec -= 1;
        tv->tv_usec += 1000000;
    }
    
    pthread_mutex_unlock(&time_mutex);
    return res;
}

time_t time(time_t *tloc) {
    if (!initialized) init_speedhack();
    
    time_t res = orig_time(NULL);

    pthread_mutex_lock(&time_mutex);

    double diff = difftime(res, base_time_val);
    diff *= current_speed_factor;
    time_t fake_time = base_fake_time_val + (time_t)diff;
    
    if (tloc) *tloc = fake_time;
    
    pthread_mutex_unlock(&time_mutex);
    return fake_time;
}