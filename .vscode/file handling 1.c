#include <stdio.h>
#include <conio.h>
int main() {
    FILE *file;
    char ch;

    file = fopen("output.txt", "w");
    if (file == NULL) {
        printf("FILE cannot be opened \n");     
        return 1;
    }

    printf("Enter characters (press ',' to stop):\n");

    while (1) {
        ch = getchar();
        if (ch == ',') {
            break;  
        }
        fputc(ch, file);
    }

    fclose(file);

    file = fopen("output.txt", "r");
    if (file == NULL) {
             printf("FILE cannot be opened \n"); 
        return 1;
    }

    printf("Content stored in the file:\n");
    while ((ch = fgetc(file)) != EOF) {
        putchar(ch);
    }

    fclose(file);
    getch();
    return 0;
}

