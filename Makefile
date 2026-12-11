CHROME ?= /Applications/Google Chrome.app/Contents/MacOS/Google Chrome
HEADLESS = "$(CHROME)" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files \
	--user-data-dir=$(CURDIR)/build/chrome
PAGE ?= index.html
# The master cut of the film, rendered in the hammerola repository's promo/ (not tracked there).
SRC ?= ../hammerola/promo/hammerola-promo-v4.mp4
# Second of the film the poster is taken from: the cabinet in the hub, no caption or tag over it.
POSTER_AT ?= 101.8

.PHONY: help serve shots video clean

help:
	@echo "make serve      the site on http://localhost:8000"
	@echo "make shots      build/desktop.png (1440 px) and build/phone.png (390 px) of PAGE (index.html)"
	@echo "make video      video/hammerola-promo.mp4 and video/poster.jpg from SRC (the master cut)"
	@echo "make clean      remove build/"

serve:
	python3 -m http.server 8000

shots:
	mkdir -p build
	$(HEADLESS) --window-size=1440,3200 --screenshot=$(CURDIR)/build/desktop.png file://$(CURDIR)/$(PAGE)
	$(HEADLESS) --window-size=800,6000 --screenshot=$(CURDIR)/build/phone-frame.png "file://$(CURDIR)/tools/phone.html?$(PAGE)"
	python3 -c "from PIL import Image; Image.open('build/phone-frame.png').crop((0, 0, 390, 6000)).save('build/phone.png')"
	rm build/phone-frame.png

# GitHub refuses a file over 100 MB and Pages does not serve LFS objects, so the film is a
# plain file re-encoded to stay well under that; faststart lets it play while it loads.
video:
	ffmpeg -v error -y -i $(SRC) -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p \
		-c:a aac -b:a 128k -movflags +faststart video/hammerola-promo.mp4
	ffmpeg -v error -y -ss $(POSTER_AT) -i $(SRC) -frames:v 1 -q:v 3 video/poster.jpg
	@ls -l video/

clean:
	rm -rf build
